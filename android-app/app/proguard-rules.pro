# Keep JavascriptInterface bridge methods intact if minification is ever enabled
-keepclassmembers class com.umrah.guide.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
