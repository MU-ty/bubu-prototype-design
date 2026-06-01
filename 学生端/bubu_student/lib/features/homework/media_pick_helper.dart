import 'media_pick_helper_stub.dart'
    if (dart.library.html) 'media_pick_helper_web.dart'
    as picker;
import 'media_pick_result.dart';

Future<MediaPickResult?> pickPhotoFromGallery() =>
    picker.pickPhotoFromGallery();

Future<MediaPickResult?> capturePhotoWithCamera() =>
    picker.capturePhotoWithCamera();
