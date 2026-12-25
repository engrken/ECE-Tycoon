'use strict';

const { withAppBuildGradle } = require('@expo/config-plugins');

function findMatchingBrace(source, openIndex) {
  let depth = 0;
  let quote = null;
  let lineComment = false;
  let blockComment = false;

  for (let index = openIndex; index < source.length; index += 1) {
    const current = source[index];
    const next = source[index + 1];

    if (lineComment) {
      if (current === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (current === '*' && next === '/') {
        blockComment = false;
        index += 1;
      }
      continue;
    }
    if (quote) {
      if (current === '\\') {
        index += 1;
      } else if (current === quote) {
        quote = null;
      }
      continue;
    }
    if (current === '/' && next === '/') {
      lineComment = true;
      index += 1;
      continue;
    }
    if (current === '/' && next === '*') {
      blockComment = true;
      index += 1;
      continue;
    }
    if (current === "'" || current === '"' || current === String.fromCharCode(96)) {
      quote = current;
      continue;
    }
    if (current === '{') depth += 1;
    if (current === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }

  throw new Error('Unbalanced Gradle block while configuring Play upload signing.');
}

function findBlock(source, label, startAt = 0, endBefore = source.length) {
  const pattern = new RegExp('\\b' + label + '\\s*\\{', 'g');
  pattern.lastIndex = startAt;
  const match = pattern.exec(source);
  if (!match || match.index >= endBefore) return null;

  const open = source.indexOf('{', match.index);
  const close = findMatchingBrace(source, open);
  if (close >= endBefore) return null;
  return { start: match.index, open, close };
}

const releaseSigningBlock = [
  'release {',
  '            storeFile file(System.getenv("ANDROID_UPLOAD_KEYSTORE_PATH"))',
  '            storePassword System.getenv("ANDROID_UPLOAD_STORE_PASSWORD")',
  '            keyAlias System.getenv("ANDROID_UPLOAD_KEY_ALIAS")',
  '            keyPassword System.getenv("ANDROID_UPLOAD_KEY_PASSWORD")',
  '        }'
].join('\n');

function withPlayUploadSigning(config) {
  // Direct-install APK smoke tests use the standard Expo debug keystore.
  // The Play AAB workflow exports the registered upload-key path before prebuild.
  if (!process.env.ANDROID_UPLOAD_KEYSTORE_PATH) {
    return withAppBuildGradle(config, (mod) => {
      let source = mod.modResults.contents;
      const androidBlock = findBlock(source, 'android');
      const signingBlock = androidBlock
        ? findBlock(source, 'signingConfigs', androidBlock.open + 1, androidBlock.close)
        : null;
      const debugSigning = signingBlock
        ? findBlock(source, 'debug', signingBlock.open + 1, signingBlock.close)
        : null;
      if (!debugSigning) {
        throw new Error('The Android debug signing config is missing; refusing to create an unsigned APK.');
      }

      const buildTypesBlock = androidBlock
        ? findBlock(source, 'buildTypes', androidBlock.open + 1, androidBlock.close)
        : null;
      const releaseBuildType = buildTypesBlock
        ? findBlock(source, 'release', buildTypesBlock.open + 1, buildTypesBlock.close)
        : null;
      if (!releaseBuildType) {
        throw new Error('Could not find the Android release build type for debug-signed APK testing.');
      }

      let releaseBody = source.slice(releaseBuildType.open + 1, releaseBuildType.close);
      const assignment = /^([ \t]*)signingConfig\s+signingConfigs\.([A-Za-z0-9_]+)\s*$/m;
      const existingAssignment = releaseBody.match(assignment);
      if (existingAssignment) {
        if (existingAssignment[2] !== 'debug') {
          releaseBody = releaseBody.replace(assignment, '$1signingConfig signingConfigs.debug');
        }
      } else {
        releaseBody = '\n            signingConfig signingConfigs.debug' + releaseBody;
      }
      source = source.slice(0, releaseBuildType.open + 1)
        + releaseBody
        + source.slice(releaseBuildType.close);
      mod.modResults.contents = source;
      return mod;
    });
  }

  return withAppBuildGradle(config, (mod) => {
    let source = mod.modResults.contents;
    const androidBlock = findBlock(source, 'android');
    if (!androidBlock) {
      throw new Error('Could not find the Android Gradle block for Play upload signing.');
    }

    let signingBlock = findBlock(source, 'signingConfigs', androidBlock.open + 1, androidBlock.close);
    if (!signingBlock) {
      source = source.slice(0, androidBlock.close)
        + '\n    signingConfigs {\n    }\n'
        + source.slice(androidBlock.close);
      const refreshedAndroid = findBlock(source, 'android');
      signingBlock = findBlock(source, 'signingConfigs', refreshedAndroid.open + 1, refreshedAndroid.close);
    }
    if (!signingBlock) {
      throw new Error('Could not create Android signingConfigs for Play upload signing.');
    }

    const existingReleaseSigning = findBlock(source, 'release', signingBlock.open + 1, signingBlock.close);
    if (existingReleaseSigning) {
      source = source.slice(0, existingReleaseSigning.start)
        + releaseSigningBlock
        + source.slice(existingReleaseSigning.close + 1);
    } else {
      const closeLineStart = source.lastIndexOf('\n', signingBlock.close) + 1;
      const closingIndent = source.slice(closeLineStart, signingBlock.close);
      source = source.slice(0, closeLineStart)
        + closingIndent + '    ' + releaseSigningBlock + '\n'
        + source.slice(closeLineStart);
    }

    const refreshedAndroid = findBlock(source, 'android');
    const buildTypesBlock = findBlock(source, 'buildTypes', refreshedAndroid.open + 1, refreshedAndroid.close);
    if (!buildTypesBlock) {
      throw new Error('Could not find Android buildTypes for the release signing override.');
    }
    const releaseBuildType = findBlock(source, 'release', buildTypesBlock.open + 1, buildTypesBlock.close);
    if (!releaseBuildType) {
      throw new Error('Could not find the Android release build type.');
    }

    let releaseBody = source.slice(releaseBuildType.open + 1, releaseBuildType.close);
    const signingAssignment = /^([ \t]*)signingConfig\s+signingConfigs\.[A-Za-z0-9_]+\s*$/m;
    if (signingAssignment.test(releaseBody)) {
      releaseBody = releaseBody.replace(signingAssignment, '$1signingConfig signingConfigs.release');
    } else {
      releaseBody = '\n            signingConfig signingConfigs.release' + releaseBody;
    }
    if (!releaseBody.includes('signingConfig signingConfigs.release')) {
      throw new Error('Failed to bind the release variant to the Play upload signing key.');
    }

    source = source.slice(0, releaseBuildType.open + 1)
      + releaseBody
      + source.slice(releaseBuildType.close);
    mod.modResults.contents = source;
    return mod;
  });
}

module.exports = withPlayUploadSigning;
