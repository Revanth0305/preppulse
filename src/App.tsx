import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { TodayView } from './components/TodayView';
import { CalendarView } from './components/CalendarView';
import { CodingLogView } from './components/CodingLogView';
import { RevisionsView } from './components/RevisionsView';
import { TopicsDefenseView } from './components/TopicsDefenseView';
import { FeedbackJobsView } from './components/FeedbackJobsView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';

function AppRouter() {
  const { activeTab } = useApp();

  switch (activeTab) {
    case 'today':
      return <TodayView />;
    case 'calendar':
      return <CalendarView />;
    case 'coding':
      return <CodingLogView />;
    case 'revisions':
      return <RevisionsView />;
    case 'topics':
      return <TopicsDefenseView />;
    case 'feedback':
      return <FeedbackJobsView />;
    case 'analytics':
      return <AnalyticsView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <TodayView />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <AppRouter />
      </Layout>
    </AppProvider>
  );
}
