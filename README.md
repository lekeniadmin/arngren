# Arngren Storefront Prototype

A static, front-end redesign of the Arngren storefront. The site includes product browsing, search, product comparison, a browser-based cart and checkout flow, and help pages. It is a prototype: cart and order data stay in the browser's `localStorage`, and no payment is processed.

## Run locally

From the repository root, start a local web server:

```bash
python -m http.server 8000 --directory site
```

Then open [http://127.0.0.1:8000](http://127.0.0.1:8000). An internet connection is needed for fonts, icons, and Tailwind CSS loaded from CDNs.

## Deploy to Netlify

The root-level [`netlify.toml`](netlify.toml) configures Netlify to publish the `site/` directory. In Netlify, use the repository root as the base directory; no build command is required.

## Pages and features

- Homepage and product categories with filters, sorting, and pagination
- Product details, image gallery, and related products
- Search, comparison, and browser-based cart
- Checkout form validation and a local order confirmation
- Help, delivery, returns, warranty, contact, about, and 404 pages

## Rebuild the static pages

After updating the Stitch exports, run these commands from the repository root:

```bash
python tools/fetch_stock_images.py
python tools/build_site.py
```

The image-fetching step is only needed when the stock photos are not already present. The build script regenerates the HTML pages in `site/`.

For detailed page notes, image credits, and prototype behavior, see [`site/README.md`](site/README.md).
