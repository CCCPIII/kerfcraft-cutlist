import { renderToString } from 'react-dom/server';
import App, { type CutPageRoute } from './App';

export function renderPageHtml(route: CutPageRoute): string {
  return renderToString(<App initialRoute={route} />);
}
