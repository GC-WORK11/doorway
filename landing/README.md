# doorway landing

The product page: https://doorway-01.vercel.app

A single static file (`index.html`) plus the walkthrough video — deploys as a
plain static Vercel project (`doorway-01`, no framework, no build). The video
is the same walkthrough embedded in the repo README.

## deploy

```
cd landing
vercel deploy --prod
# then re-alias doorway-01.vercel.app to the new deployment id
```

Note: `doorway-ide.vercel.app` is the older landing in a different Vercel
account this repository's automation cannot reach — this one is the canonical
updatable surface.
