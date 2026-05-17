export default function PlaceholderPage({ title, description }) {
  return (
    <>
      <h1 className="page-title">{title}</h1>
      <p className="page-subtitle">{description}</p>
      <div className="card">
        <p style={{ marginTop: 0 }}>This section is coming soon. Check back later.</p>
      </div>
    </>
  )
}
