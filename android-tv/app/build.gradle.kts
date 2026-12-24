plugins {
    id("com.android.application")
}

// The page the TV opens. The app is only a shell, so new questions and design
// changes reach the TV when the website deploys, with no new app release.
// Change the default here if the site gets its own domain, or override one
// build with `-PstartUrl=https://...` (the GitHub workflow has a box for it).
val startUrl: String = (findProperty("startUrl") as String?)
    ?: "https://gamenight.brandonshields.com/tv"

// Release signing comes from GitHub secrets, so the key never lives in the repo.
val keystorePath: String? = System.getenv("TV_KEYSTORE_PATH")
val hasUploadKey = !keystorePath.isNullOrBlank() && file(keystorePath).exists()

android {
    namespace = "com.brandonshields.gamenight"
    compileSdk = 36

    defaultConfig {
        // Permanent once the app is on Google Play.
        applicationId = "com.brandonshields.gamenight"
        minSdk = 24
        targetSdk = 36
        versionCode = (findProperty("versionCode") as String?)?.toInt() ?: 1
        versionName = (findProperty("versionName") as String?) ?: "1.0.0"
        buildConfigField("String", "START_URL", "\"$startUrl\"")
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        if (hasUploadKey) {
            create("upload") {
                storeFile = file(keystorePath!!)
                storePassword = System.getenv("TV_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("TV_KEY_ALIAS")
                keyPassword = System.getenv("TV_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (hasUploadKey) signingConfig = signingConfigs.getByName("upload")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
