const Panel = ({ title, subtitle, action, children, className = '' }) => (
  <section className={`panel ${className}`}>
    {(title || action) && (
      <div className="panel-head">
        <div>
          {title && <h2 className="panel-title">{title}</h2>}
          {subtitle && <p className="panel-subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>
    )}
    {children}
  </section>
);

export default Panel;
