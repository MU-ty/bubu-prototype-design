// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use

import 'dart:async';
import 'dart:convert';
import 'dart:html' as html;

import 'media_pick_result.dart';

Future<MediaPickResult?> pickPhotoFromGallery() =>
    _pickImage(sourceLabel: '相册选择', capture: false);

Future<MediaPickResult?> capturePhotoWithCamera() =>
    _pickImage(sourceLabel: '拍照', capture: true);

Future<MediaPickResult?> _pickImage({
  required String sourceLabel,
  required bool capture,
}) async {
  final input = html.FileUploadInputElement()
    ..accept = 'image/*'
    ..multiple = false
    ..style.display = 'none';
  if (capture) {
    input.setAttribute('capture', 'environment');
  }

  html.document.body?.append(input);
  final completer = Completer<MediaPickResult?>();

  input.onChange.first.then((_) async {
    final file = input.files?.isNotEmpty == true ? input.files!.first : null;
    if (file == null) {
      input.remove();
      completer.complete(null);
      return;
    }

    final reader = html.FileReader();
    reader.readAsDataUrl(file);
    await reader.onLoad.first;
    input.remove();

    final dataUrl = reader.result as String;
    final comma = dataUrl.indexOf(',');
    final payload = comma >= 0 ? dataUrl.substring(comma + 1) : dataUrl;
    completer.complete(
      MediaPickResult(
        name: file.name,
        size: file.size,
        bytes: base64Decode(payload),
        sourceLabel: sourceLabel,
      ),
    );
  });

  input.click();
  return completer.future;
}
