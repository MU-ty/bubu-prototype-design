import 'dart:convert';

import 'package:http/http.dart' as http;

import 'api_config.dart';

/// HTTP 客户端：自动附加 Bearer Token，统一错误处理。
class ApiClient {
  ApiClient({String? baseUrl, this.token}) : baseUrl = baseUrl ?? ApiConfig.apiBase;

  final String baseUrl;
  String? token;

  Map<String, String> get _headers => {
    'Content-Type': 'application/json',
    if (token != null && token!.isNotEmpty) 'Authorization': 'Bearer $token',
  };

  Uri _uri(String path, [Map<String, String>? query]) {
    final normalized = path.startsWith('/') ? path : '/$path';
    return Uri.parse('$baseUrl$normalized').replace(queryParameters: query);
  }

  Future<Map<String, dynamic>> get(String path, {Map<String, String>? query}) async {
    final res = await http.get(_uri(path, query), headers: _headers);
    return _decode(res);
  }

  Future<Map<String, dynamic>> post(String path, [Map<String, dynamic>? body]) async {
    final res = await http.post(
      _uri(path),
      headers: _headers,
      body: body == null ? null : jsonEncode(body),
    );
    return _decode(res);
  }

  Map<String, dynamic> _decode(http.Response res) {
    Map<String, dynamic> data = {};
    if (res.body.isNotEmpty) {
      final decoded = jsonDecode(res.body);
      if (decoded is Map<String, dynamic>) {
        data = decoded;
      } else if (decoded is Map) {
        data = Map<String, dynamic>.from(decoded);
      }
    }
    if (res.statusCode >= 400) {
      final detail = data['detail'];
      String message = '请求失败 (${res.statusCode})';
      if (detail is Map) {
        message = detail['message']?.toString() ?? message;
      } else if (detail is String) {
        message = detail;
      }
      throw ApiException(res.statusCode, message, data);
    }
    return data;
  }
}

class ApiException implements Exception {
  final int statusCode;
  final String message;
  final Map<String, dynamic> body;

  const ApiException(this.statusCode, this.message, this.body);

  @override
  String toString() => message;
}
