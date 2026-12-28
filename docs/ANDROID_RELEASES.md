# Android APK builds and releases

PolyForge builds an unsigned debug APK for pull requests. Trusted pushes to `main` build a signed Release APK and publish it as a GitHub pre-release with a direct APK download. A version tag such as `v0.1.0` builds and publishes the signed APK as a versioned pre-release. Main-build releases use unique tags (`android-build-N`) so every successful build remains downloadable after Actions artifact retention expires.

## One-secret signing setup

Create one repository Actions secret with this exact name:

`POLYFORGE_ANDROID_SIGNING_BUNDLE`

Its value must be a JSON object (plain JSON or Base64-encoded JSON) with these four fields:

```json
{
  "keystoreBase64": "BASE64_ENCODED_KEYSTORE_FILE",
  "storePassword": "YOUR_KEYSTORE_PASSWORD",
  "keyAlias": "YOUR_KEY_ALIAS",
  "keyPassword": "YOUR_KEY_PASSWORD"
}
```

- `keystoreBase64` is the Base64-encoded content of the persistent `.jks` or `.keystore` file.
- `storePassword` and `keyPassword` are the passwords used when that keystore and key were created.
- `keyAlias` is the exact alias stored inside the keystore.

Keep the keystore and all passwords private. Do not commit the keystore, the JSON bundle, or a generated `keystore.properties` file to the repository. The workflow writes temporary signing files only on the GitHub runner and does not upload them; only the resulting APK is published.

The secret must be configured before the first trusted `main` push or version-tag build. If the secret is missing or malformed, the release job fails clearly instead of producing an unsigned Release APK. Never paste the secret value into an issue, pull request, chat, or workflow log.

## When builds run

| Event | Output |
|---|---|
| Pull request targeting `main` | Unsigned debug APK artifact; signing secrets are not accessed |
| Push to `main` | Signed Release APK, verified with `apksigner`, uploaded as a GitHub pre-release with a direct download |
| Manual run on `main` | Signed Release APK artifact |
| Push a tag matching `v*` | Signed APK plus a versioned GitHub pre-release with the APK attached |

The project is still pre-alpha. A successful signed build confirms that the APK is signed; it does not replace installation and smoke testing on a physical Android device.
