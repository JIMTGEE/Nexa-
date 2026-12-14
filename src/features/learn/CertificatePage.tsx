import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award } from 'lucide-react';
import { getCertificate, type Certificate } from '../../services/learn';

export default function CertificatePage() {
  const { code = '' } = useParams();
  const [certificate, setCertificate] = useState<Certificate | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setCertificate(undefined); setError(null);
    getCertificate(code)
      .then((c) => active && setCertificate(c))
      .catch(() => active && setError('Could not load this certificate.'));
    return () => { active = false; };
  }, [code]);

  if (error) {
    return (
      <section>
        <h1>Certificate</h1>
        <p role="alert" className="error">{error}</p>
        <Link to="/learn">Back to Learn</Link>
      </section>
    );
  }
  if (certificate === undefined) return <p role="status" className="status">Loading…</p>;
  if (certificate === null) {
    return (
      <section>
        <h1>Certificate</h1>
        <p className="empty">No certificate found for this code.</p>
        <Link to="/learn">Back to Learn</Link>
      </section>
    );
  }

  return (
    <section>
      <h1>Certificate</h1>
      <div className="certificate-card">
        <Award size={36} className="certificate-icon" aria-hidden="true" />
        <p className="certificate-eyebrow">Certificate of completion</p>
        <p className="certificate-name">{certificate.holderName}</p>
        <p className="certificate-course">has completed</p>
        <p className="certificate-course-title">{certificate.courseTitle}</p>
        <p className="certificate-issuer">Awarded by Nexa</p>
        <p className="certificate-meta">
          {new Date(certificate.issuedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
          {' · '}{certificate.code}
        </p>
      </div>
      <p><Link to="/learn">Back to Learn</Link></p>
    </section>
  );
}
