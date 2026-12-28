# Android APK builds and releases

PolyForge builds an unsigned debug APK for pull requests. Trusted pushes to `main` build a signed Release APK and publish it as a GitHub pre-release with a direct APK download. A version tag such as `v0.1.0` builds and publishes the signed APK as a versioned pre-release. Main-build releases use unique tags (`android-build-N`) so every successful build remains downloadable after Actions artifact retention expires.

## One-secret signing setup

Create one repository Actions secret with this exact name:

`POLYFORGE_ANDROID_SIGNING_BUNDLE_B64`

Its value is **one Base64 string**. It is a Base64-encoded ZIP archive containing exactly two files:

```text
keystore.properties
app/polyforge-release.keystore
```

The properties file inside the archive contains the keystore path, password, key alias, and key password. They are generated together and stored inside the same protected secret value. The GitHub workflow validates the archive, extracts it only on a trusted runner, masks the passwords, and never uploads the ZIP or temporary signing files. The generated bundle uses the fixed alias `polyforge-release` and 64-character lowercase hexadecimal values for both passwords; the workflow rejects other formats so Java Properties cannot reinterpret backslashes or escape characters.

Use the generated signing-value file supplied separately by the maintainer, then paste the **entire one-line Base64 value** into the repository Actions secret named above. Do not add quotes, JSON braces, or line breaks.

This replaces the old four-field JSON payload. The former `POLYFORGE_ANDROID_SIGNING_BUNDLE` secret is no longer read and can be removed after the new secret is saved.

Keep an offline, private backup of the generated Base64 file. It contains the permanent Android signing private key. Do not commit it, upload it as an artifact, share it, or regenerate it once the APK has been distributed.


## When builds run

| Event | Output |
|---|---|
| Pull request targeting `main` | Unsigned debug APK artifact; signing secrets are not accessed |
| Push to `main` | Signed Release APK, verified with `apksigner`, uploaded as a GitHub pre-release with a direct download |
| Manual run on `main` | Signed Release APK artifact |
| Push a tag matching `v*` | Signed APK plus a versioned GitHub pre-release with the APK attached |

The project is still pre-alpha. A successful signed build confirms that the APK is signed; it does not replace installation and smoke testing on a physical Android device.
