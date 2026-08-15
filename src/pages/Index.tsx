import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Settings } from 'lucide-react';
import ProfileCard from '@/components/ProfileCard';
import MainContent from '@/components/MainContent';
import FloatingContactButton from '@/components/FloatingContactButton';
import Navbar from '@/components/Navbar';
import { usePersonalInfo } from '@/hooks/useCMSData';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

const Index = () => {
  const { data: personalInfo } = usePersonalInfo();
  const { user, isAdmin } = useAuth();

  return (
    <>
      <Helmet>
        <title>{personalInfo?.name || 'Manish Singh'} | Data Scientist & Data Analyst Portfolio</title>
        <meta name="description" content={personalInfo?.bio?.substring(0, 160) || 'Data Scientist and Data Analyst portfolio'} />
        <meta name="keywords" content="Data Scientist, Data Analyst, Power BI, Python, SQL, Machine Learning, Portfolio" />
        <meta property="og:title" content={`${personalInfo?.name || 'Manish Singh'} - Data Scientist Portfolio`} />
        <meta property="og:description" content={personalInfo?.bio?.substring(0, 160) || 'Data Scientist portfolio'} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${personalInfo?.name || 'Manish Singh'} - Data Scientist`} />
        <meta name="twitter:description" content={personalInfo?.bio?.substring(0, 160) || 'Data Scientist portfolio'} />
        <link rel="canonical" href="https://manish-singh.com" />
      </Helmet>

      <div className="relative min-h-screen bg-background">
        {/* Ambient page glows — clipped in their own layer so sticky still works */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="amber-orb-soft -top-40 left-1/4 h-[28rem] w-[28rem]" />
          <div className="amber-orb-soft top-[45%] -right-40 h-[26rem] w-[26rem]" />
        </div>

        <div className="relative z-10">
          <Navbar />
          {/* Admin Link */}
          {user && isAdmin && (
            <div className="fixed top-4 right-4 z-50">
              <Button variant="outline" size="sm" className="rounded-full" asChild>
                <Link to="/admin">
                  <Settings className="w-4 h-4 mr-2" />
                  Admin
                </Link>
              </Button>
            </div>
          )}

          <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-20">
            <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">
              {/* Left Sidebar - Profile Card */}
              <aside className="w-full lg:w-80 xl:w-[22rem] lg:flex-shrink-0 lg:self-start lg:sticky lg:top-24">
                <div>
                  <ProfileCard />
                </div>
              </aside>

              {/* Main Content */}
              <main className="flex-1 min-w-0">
                <MainContent />
              </main>
            </div>
          </div>

          {/* Footer */}
          <footer className="mt-20 border-t border-foreground/5 py-10">
            <div className="container mx-auto flex flex-col items-center gap-2 px-4 text-center">
              <span className="text-lg font-display font-semibold tracking-tight text-foreground">
                {personalInfo?.name || 'Manish Singh'}
              </span>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground/60">
                © {new Date().getFullYear()} — All rights reserved
              </p>
            </div>
          </footer>

          {/* Floating Contact Button */}
          <FloatingContactButton />
        </div>
      </div>

    </>
  );
};

export default Index;
