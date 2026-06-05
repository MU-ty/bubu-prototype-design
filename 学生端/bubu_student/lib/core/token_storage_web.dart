import 'dart:html' as html;

const String studentTokenKey = 'bubu:studentToken';

String? readStoredToken() => html.window.localStorage[studentTokenKey];

void writeStoredToken(String? token) {
  if (token == null || token.isEmpty) {
    html.window.localStorage.remove(studentTokenKey);
    return;
  }
  html.window.localStorage[studentTokenKey] = token;
}
