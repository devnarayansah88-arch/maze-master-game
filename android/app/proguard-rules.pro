# Minimal, evidence-based ProGuard/R8 rules for MAZE MASTER (release).
#
# Already covered automatically by AAR consumer rules (not duplicated here):
# - @capacitor/android ships consumerProguardFiles 'proguard-rules.pro' covering
#   @CapacitorPlugin, extends com.getcapacitor.Plugin, annotations, callbacks, and Cordova.
# - com.google.android.gms:play-services-ads and com.google.android.ump:user-messaging-platform
#   package their own consumer ProGuard/R8 rules inside their AARs.
#
# Note: @capacitor-community/admob@8.5.1 does not declare consumerProguardFiles,
# so we explicitly preserve its plugin bridge entry point below.

# Main launcher activity referenced by AndroidManifest.xml
-keep public class com.mazemaster.game.MainActivity {
    public <init>();
}

# Capacitor AdMob plugin entry point invoked via reflection from Capacitor bridge
-keep @com.getcapacitor.annotation.CapacitorPlugin public class com.getcapacitor.community.admob.AdMob {
    @com.getcapacitor.PluginMethod public <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
}

# Preserve line numbers for Play Console mapping.txt crash deobfuscation
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

