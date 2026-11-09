# Looks are made through a provider adapter, other AI jobs through the AI Gateway

Making a Look is the one AI job where the best model may live outside a general gateway: dedicated try-on engines such as Genlook and Google Vertex Virtual Try-On sit beside general image models such as Gemini 3.1 Flash Image and Nano Banana. So Look creation goes through our own try-on provider adapter that normalises inputs, results, errors and cost per call, with Vercel AI Gateway as the only provider in v1; fal.ai, Google Cloud and Genlook are each added as one file behind the same interface only when the owners want to test them. Every other AI job (Store check, Catalog check, Store summary, photo check, Stylist) is text or image understanding and goes straight through the AI Gateway by model id. The model for each job is configuration that Admins can change in the app, and every Look records which provider and model made it, how long it took and what it cost.

## Consequences

- Providers differ in what they accept: dedicated try-on engines usually take one garment per call, so the adapter chains calls for a top plus a bottom and sums their cost; a provider that cannot use Outfit Shots makes the Stylist pick Garments only while it is selected.
- Swapping the Look model is a settings change, not a deploy.
