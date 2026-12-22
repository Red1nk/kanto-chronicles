# ProGuard rules for Kanto Chronicles
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class com.kantochronicles.app.model.**$$serializer { *; }
-keepclassmembers class com.kantochronicles.app.model.** {
    *** Companion;
}
-keepclasseswithmembers class com.kantochronicles.app.model.** {
    kotlinx.serialization.KSerializer serializer(...);
}
