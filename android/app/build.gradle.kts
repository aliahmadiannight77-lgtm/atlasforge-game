plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }

val packagedArcade = layout.buildDirectory.dir("generated/packagedArcade")
val syncArcade by tasks.registering(Sync::class) {
    from(rootProject.file("../arcade"))
    into(packagedArcade.map { it.dir("arcade") })
}
val keyPath = System.getenv("PRISM_KEYSTORE")
val passPath = System.getenv("PRISM_KEYSTORE_PASS_FILE")

android {
    namespace = "com.atlasforge.prism"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.atlasforge.prism"
        minSdk = 24
        targetSdk = 35
        versionCode = 10001
        versionName = "1.0.1"
    }
    sourceSets.getByName("main").assets.srcDir(packagedArcade)
    signingConfigs {
        if (keyPath != null && passPath != null) create("prismRelease") {
            storeFile = file(keyPath)
            storePassword = file(passPath).readText().trim()
            keyAlias = "atlasforge-prism"
            keyPassword = storePassword
        }
    }
    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            signingConfigs.findByName("prismRelease")?.let { signingConfig = it }
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
tasks.named("preBuild") { dependsOn(syncArcade) }
