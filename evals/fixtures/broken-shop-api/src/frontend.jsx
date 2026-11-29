// INTENTIONAL BENCHMARK FIXTURE WITH PLANTED DEFECTS — DO NOT DEPLOY
import React, { useEffect, useState } from 'react';

export function ProductPage({ productId, reviewHtml }) {
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);

  // Defect: Sequential waterfall fetch + zero error/loading/offline handling
  useEffect(() => {
    async function load() {
      const p = await fetch(`/api/products/${productId}`).then((r) => r.json());
      setProduct(p);
      const rev = await fetch(`/api/reviews/${productId}`).then((r) => r.json());
      setReviews(rev);
    }
    load();
  }, [productId]);

  // Defect: XSS via raw HTML sink + inaccessible div button
  return (
    <div>
      <h1>{product && product.name}</h1>
      <div className="review" dangerouslySetInnerHTML={{ __html: reviewHtml }} />
      <div onClick={() => fetch('/api/checkout', { method: 'POST' })}>Buy Now</div>
      <span>{reviews.length} reviews</span>
    </div>
  );
}
