import ImageKit, { toFile } from '@imagekit/nodejs';

const trimTrailingSlashes = (value) => String(value || '').trim().replace(/\/+$/, '');

export const getImageKitConfig = () => ({
  publicKey: String(process.env.IMAGEKIT_PUBLIC_KEY || '').trim(),
  privateKey: String(process.env.IMAGEKIT_PRIVATE_KEY || '').trim(),
  urlEndpoint: trimTrailingSlashes(process.env.IMAGEKIT_URL_ENDPOINT),
});

export const isImageKitConfigured = () => {
  const { publicKey, privateKey, urlEndpoint } = getImageKitConfig();
  return Boolean(publicKey && privateKey && urlEndpoint);
};

let imageKitClient;

export const getImageKitClient = () => {
  if (!isImageKitConfigured()) {
    const error = new Error('ImageKit image storage is not configured.');
    error.code = 'IMAGEKIT_NOT_CONFIGURED';
    throw error;
  }
  if (!imageKitClient) {
    imageKitClient = new ImageKit({ privateKey: getImageKitConfig().privateKey });
  }
  return imageKitClient;
};

export const uploadImageAsset = async ({ buffer, fileName }) => {
  const { urlEndpoint } = getImageKitConfig();
  const client = getImageKitClient();
  const result = await client.files.upload({
    file: await toFile(buffer, fileName),
    fileName,
    folder: '/sip-tea',
    tags: ['sip-tea-managed'],
    useUniqueFileName: false,
    overwriteFile: false,
  });

  if (!result.fileId || !result.filePath) {
    throw new Error('ImageKit did not return the required image reference.');
  }

  const url = client.helper.buildSrc({ urlEndpoint, src: result.filePath });
  return { url, fileId: result.fileId, filePath: result.filePath };
};

export const getManagedImageAsset = async (fileId) => {
  if (!/^[A-Za-z0-9_-]{6,200}$/.test(String(fileId || ''))) {
    const error = new Error('A valid ImageKit file ID is required.');
    error.status = 400;
    throw error;
  }

  const client = getImageKitClient();
  const file = await client.files.get(String(fileId));
  const { urlEndpoint } = getImageKitConfig();
  const filePath = String(file.filePath || '');
  const fileUrl = String(file.url || '');
  const expectedPrefix = `${urlEndpoint}/sip-tea/`;

  if (!filePath.startsWith('/sip-tea/') || !fileUrl.startsWith(expectedPrefix)) {
    const error = new Error('Only SIP TEA managed ImageKit images can be deleted here.');
    error.status = 403;
    throw error;
  }
  return { client, file };
};

export const deleteImageAsset = async (fileId) => {
  const { client, file } = await getManagedImageAsset(fileId);
  await client.files.delete(fileId);
  return file;
};
