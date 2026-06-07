// ignore: deprecated_member_use, avoid_web_libraries_in_flutter
import 'dart:html' as html;

String? currentBrowserHref() => html.window.location.href;

void replaceBrowserHrefWithHome() {
  final uri = Uri.tryParse(html.window.location.href);
  if (uri == null) return;

  final query = Map<String, String>.from(uri.queryParameters)..remove('page');
  final cleanUri = uri.replace(queryParameters: query.isEmpty ? null : query);
  html.window.history.replaceState(null, '', cleanUri.toString());
}
