import { useLanguage } from "./translations/LanguageProvider";
import { Component, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";

export class ViewerBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <Recovery />;
  }
}

function Recovery() {
  const { t, locale } = useLanguage();
  return (
    <main className="viewer-recovery">
      <section role="alert">
        <span className="overline">Anatomy Studio</span>
        <h1>{t('The viewer stopped responding.')}</h1>
        <p>
          {t('Reload this view or open the male atlas with the default layers. Neither option clears saved study progress.')}
        </p>
        <button className="primary" onClick={() => location.reload()}>
          <RotateCcw /> {t('Reload this view')}
        </button>
        <a href={locale === 'en' ? '?body=male' : `?body=male&lang=${locale}`}>{t('Open the male atlas')}</a>
      </section>
    </main>
  );
}
