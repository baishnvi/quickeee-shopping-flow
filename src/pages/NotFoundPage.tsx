import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="page container empty-page">
      <div className="empty-art" aria-hidden="true">
        <span className="empty-art__big">404</span>
        <span className="empty-art__emoji">
          <Compass size={44} strokeWidth={1.7} />
        </span>
      </div>
      <p className="eyebrow">WRONG TURN, GOOD VIBES</p>
      <h1 className="page-title">Yeh page bag se nikal gaya.</h1>
      <p className="page-sub">
        The page you're looking for doesn't exist — but there are 16 lovely things waiting back at
        the shop.
      </p>
      <Link to="/" className="btn btn--primary btn--lg">
        <ArrowLeft size={18} /> Back to the shop
      </Link>
    </div>
  );
}
