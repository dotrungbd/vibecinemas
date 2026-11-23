const apiOrigin = 'https://vibecinemas.phamhongnhu2412.workers.dev';

export async function onRequest({ request }) {
  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, apiOrigin);
  return fetch(new Request(upstreamUrl, request));
}
