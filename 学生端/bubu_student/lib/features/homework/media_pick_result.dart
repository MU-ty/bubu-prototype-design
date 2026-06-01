import 'dart:typed_data';

class MediaPickResult {
  final String name;
  final int size;
  final Uint8List bytes;
  final String sourceLabel;

  const MediaPickResult({
    required this.name,
    required this.size,
    required this.bytes,
    required this.sourceLabel,
  });
}
