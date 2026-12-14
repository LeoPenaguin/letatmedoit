// Object storage of the encrypted receipts. It only ever receives what the browser sealed with the account key.
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { S3_ACCESS_KEY_ID, S3_BUCKET, S3_ENDPOINT, S3_REGION, S3_SECRET_ACCESS_KEY } from '$app/env/private'

const client = new S3Client({
  endpoint: S3_ENDPOINT,
  region: S3_REGION,
  credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
  forcePathStyle: true, // bucket in the path: Garage and OVH both accept it, no DNS per bucket needed
})

export async function putObject(key: string, body: Uint8Array) {
  await client.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, Body: body }))
}

export async function getObject(key: string) {
  const { Body } = await client.send(new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }))
  // A successful GET always has a body; copied into a plain ArrayBuffer for the Response.
  return new Uint8Array(await (Body as { transformToByteArray: () => Promise<Uint8Array> }).transformToByteArray())
}

export async function deleteObject(key: string) {
  await client.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key }))
}

// Every object under the prefix, a page (at most 1,000 objects) at a time.
export async function deleteObjectsUnder(prefix: string) {
  let page
  do {
    page = await client.send(new ListObjectsV2Command({ Bucket: S3_BUCKET, Prefix: prefix }))
    const keys = (page.Contents ?? []).map(({ Key }) => ({ Key }))
    if (keys.length > 0) await client.send(new DeleteObjectsCommand({ Bucket: S3_BUCKET, Delete: { Objects: keys } }))
  } while (page.IsTruncated)
}
