import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Orb } from "./components/Orb";
import { TabBar } from "./components/TabBar";
import { useAuth } from "./lib/auth";
import Create from "./pages/Create";
import Home from "./pages/Home";
import Insights from "./pages/Insights";
import Library from "./pages/Library";
import Onboarding from "./pages/Onboarding";
import Player from "./pages/Player";
import Profile from "./pages/Profile";
import Progress from "./pages/Progress";
import Welcome from "./pages/Welcome";

export default function App() {
  const { user, profile, loading } = useAuth();
  const loc = useLocation();

  if (loading) return <div className="grid h-full place-items-center"><Orb size={120} /></div>;
  if (!user) return <Welcome />;
  if (profile && !profile.onboarded && loc.pathname !== "/welcome") return <Onboarding />;

  const showTabs = ["/", "/library", "/insights", "/profile"].includes(loc.pathname);
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<Create />} />
        <Route path="/create/progress/:id" element={<Progress />} />
        <Route path="/play/:id" element={<Player />} />
        <Route path="/library" element={<Library />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/edit" element={<Onboarding editing />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {showTabs && <TabBar />}
    </>
  );
}
