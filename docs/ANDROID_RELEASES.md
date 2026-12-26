# Android APK builds and releases

PolyForge builds a debug APK for pull requests. Trusted pushes to `main` build a signed release APK and keep it as a 30-day GitHub Actions artifact. Pushing a version tag such as `v0.1.0` builds the same signed APK and attaches it to a pre-release on the repository's GitHub Releases page.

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

Keep the keystore and all passwords private. Do not commit the keystore, the JSON bundle, or a generated `keystore.properties` file to the repository. The workflow writes temporary signing files only on the GitHub runner and does not upload them; only the resulting APK is uploaded.

If a Secret already exists under a different name, rename it to `POLYFORGE_ANDROID_SIGNING_BUNDLE`. Never paste its value into an issue, pull request, chat, or workflow log.

## When builds run

| Event | Output |
|---|---|
| Pull request targeting `main` | Unsigned debug APK artifact; no signing secret is accessed |
| Push to `main` | Signed release APK artifact (30-day retention) |
| Manual run on `main` | Signed release APK artifact |
| Push a tag matching `v*` | Signed APK artifact plus a GitHub pre-release with the APK attached |

The project is still pre-alpha. A successful signed build confirms that the artifact is signed; it does not replace installation and smoke testing on a physical Android device.
