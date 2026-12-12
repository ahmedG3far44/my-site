import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AdminThemeProvider } from './context/AdminThemeContext';
import { PortfolioProvider } from './context/PortfolioContext';
import { PortfolioPage } from './pages/PortfolioPage';
import { PublicTestimonialPage } from './pages/PublicTestimonialPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminOverview } from './components/admin/AdminOverview';
import { AboutManager } from './components/admin/AboutManager';
import { ProjectsManager } from './components/admin/ProjectsManager';
import { ExperienceManager } from './components/admin/ExperienceManager';
import { SkillsManager } from './components/admin/SkillsManager';
import { EducationManager } from './components/admin/EducationManager';
import { TestimonialsManager } from './components/admin/TestimonialsManager';
import { ContactManager } from './components/admin/ContactManager';
import { AppearanceManager } from './components/admin/AppearanceManager';
import { AdminThemesManager } from './components/admin/AdminThemesManager';
import { SeoManager } from './components/admin/SeoManager';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AdminThemeProvider>
          <PortfolioProvider>
            <Routes>
              <Route path="/" element={<PortfolioPage />} />
              <Route path="/testimonial/:token" element={<PublicTestimonialPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminOverview />} />
                  <Route path="about" element={<AboutManager />} />
                  <Route path="projects" element={<ProjectsManager />} />
                  <Route path="experience" element={<ExperienceManager />} />
                  <Route path="skills" element={<SkillsManager />} />
                  <Route path="education" element={<EducationManager />} />
                  <Route path="testimonials" element={<TestimonialsManager />} />
                  <Route path="contact" element={<ContactManager />} />
                  <Route path="appearance" element={<AppearanceManager />} />
                  <Route path="themes" element={<AdminThemesManager />} />
                  <Route path="seo" element={<SeoManager />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PortfolioProvider>
        </AdminThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
