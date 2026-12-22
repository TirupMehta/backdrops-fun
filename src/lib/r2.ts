import "server-only";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;

/** The private R2 bucket holding the <slug>.mp4 downloads. Null until every credential is set. */
const client =
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET
    ? new S3Client({
        region: "auto",
        endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
      })
    : null;

/**
 * A temporary link straight to one private file, so R2 sends the bytes instead
 * of this server. Null without credentials: callers then use their local copy.
 */
export async function signedLink(
  key: string,
  { expiresIn, saveAs }: { expiresIn: number; saveAs?: string },
): Promise<string | null> {
  if (!client) return null;
  const file = new GetObjectCommand({
    Bucket: R2_BUCKET,
    Key: key,
    ResponseContentDisposition: saveAs && `attachment; filename="${saveAs}"`,
  });
  return getSignedUrl(client, file, { expiresIn });
}
