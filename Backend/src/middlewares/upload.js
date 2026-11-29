const multer = require("multer");
const { MAX_DOC_SIZE_MB, MAX_IMAGE_SIZE_MB } = require("../config/platform");

const storage = multer.memoryStorage();

function createUpload(maxMb) {
  return multer({
    storage,
    limits: {
      fileSize: maxMb * 1024 * 1024,
    },
  }).single("file");
}

const uploadDoc = createUpload(MAX_DOC_SIZE_MB);
const uploadImage = createUpload(MAX_IMAGE_SIZE_MB);

const upload = uploadDoc;
upload.doc = uploadDoc;
upload.image = uploadImage;
upload.create = createUpload;

module.exports = upload;
module.exports.uploadDoc = uploadDoc;
module.exports.uploadImage = uploadImage;

