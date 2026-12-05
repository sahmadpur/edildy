import type { ReactElement } from 'react';
import type { FeatureKey } from '@edildy/contracts';
import { createRootRoute, createRoute, createRouter, Outlet, redirect } from '@tanstack/react-router';
import {
  ChecklistDetailRoute,
  ChecklistDraftRoute,
  ChecklistsPage,
  ChecklistVersionRoute,
  TemplateEditorRoute,
  TemplatesPage,
  TenantWorkspaceLayout,
} from '@/features/checklists/routes';
import { AuditPage } from '@/features/audit/audit-page';
import { FaqPage } from '@/features/faq/faq-page';
import { GlossaryPage } from '@/features/glossary/glossary-page';
import { ProblemsPage } from '@/features/executions/problems-page';
import { problemsSearch } from '@/features/problem-reports/routes';
import { AuditRoute } from '@/features/audits/audit-screen';
import { AuditsPage } from '@/features/audits/audits-page';
import { auditsSearch } from '@/features/audits/labels';
import { AcceptInvitePage } from '@/features/auth/accept-invite-page';
import { ForgotPasswordPage } from '@/features/auth/forgot-password-page';
import { LoginPage } from '@/features/auth/login-page';
import { ResetPasswordPage } from '@/features/auth/reset-password-page';
import { VerifyEmailPage } from '@/features/auth/verify-email-page';
import { PlatformLoginPage } from '@/features/platform/platform-login-page';
import { PlatformTenantPage } from '@/features/platform/platform-tenant-page';
import { platformSession } from '@/features/platform/platform-session';
import { GlobalTemplateEditorPage } from '@/features/platform/global-template-editor-page';
import { GlobalTemplatesPage } from '@/features/platform/global-templates-page';
import { PlatformLayout } from '@/features/platform/platform-layout';
import { PlatformTenantWorkspaceRoute } from '@/features/platform/platform-tenant-workspace';
import { PlatformTenantsPage } from '@/features/platform/platform-tenants-page';
import { HomePage } from '@/features/home/home-page';
import { NotificationsPage } from '@/features/notifications/notifications-page';
import { MessagesPage } from '@/features/notifications/messages-page';
import { messagesSearch } from '@/features/notifications/routes';
import { ReportsPage } from '@/features/reports/reports-page';
import { reportsPageSearch } from '@/features/reports/search';
import { AssignmentDetailRoute, AssignmentsRoute, CalendarRoute, NewAssignmentRoute, RosterRoute, scheduleSearch, ShiftsRoute } from '@/features/scheduling/routes';
import { tasksSearch } from '@/features/tasks/routes';
import { TasksPage } from '@/features/tasks/tasks-page';
import { SettingsPage, settingsSearch } from '@/features/settings/settings-page';
import { SitesPage } from '@/features/sites/sites-page';
import { TeamsPage } from '@/features/teams/teams-page';
import { UserDetailPage } from '@/features/users/user-detail-page';
import { PeopleTabs } from '@/features/users/people-tabs';
import { UsersPage } from '@/features/users/users-page';
import { AppShell } from '@/layouts/app-shell';
import { AuthLayout } from '@/layouts/auth-layout';
import { session, sessionHasFeature } from '@/lib/session';

const tokenSearch = (s: Record<string, unknown>): { token?: string } =>
  typeof s.token === 'string' ? { token: s.token } : {};

export const rootRoute = createRootRoute({ component: Outlet });

export const authLayout = createRoute({
  getParentRoute: () => rootRoute,
  id: 'auth',
  component: AuthLayout,
  beforeLoad: () => {
    if (session.get().status === 'authenticated') throw redirect({ to: '/' });
  },
});

/** A page of a feature the organisation's plan lacks (BR-01.03) sends the user home. */
const requireFeature = (feature: FeatureKey) => () => {
  if (!sessionHasFeature(feature)) throw redirect({ to: '/' });
};

export const appLayout = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  component: AppShell,
  beforeLoad: ({ location }) => {
    if (session.get().status !== 'authenticated')
      throw redirect({ to: '/login', search: { redirect: location.href } });
  },
});

const loginRoute = createRoute({
  getParentRoute: () => authLayout,
  path: '/login',
  component: LoginPage,
  validateSearch: (s: Record<string, unknown>): { redirect?: string } =>
    typeof s.redirect === 'string' ? { redirect: s.redirect } : {},
});
const forgotRoute = createRoute({
  getParentRoute: () => authLayout,
  path: '/forgot-password',
  component: ForgotPasswordPage,
});
const resetRoute = createRoute({
  getParentRoute: () => authLayout,
  path: '/reset-password',
  component: ResetPasswordPage,
  validateSearch: tokenSearch,
});
const acceptInviteRoute = createRoute({
  getParentRoute: () => authLayout,
  path: '/accept-invite',
  component: AcceptInvitePage,
  validateSearch: tokenSearch,
});
const verifyEmailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/verify-email',
  component: VerifyEmailPage,
  validateSearch: tokenSearch,
});

const homeRoute = createRoute({ getParentRoute: () => appLayout, path: '/', component: HomePage });
const settingsRoute = createRoute({
  getParentRoute: () => appLayout,
  path: '/settings',
  component: SettingsRoute,
  validateSearch: settingsSearch,
});
function SettingsRoute() {
  return <SettingsPage tab={settingsRoute.useSearch().tab} />;
}
const sitesRoute = createRoute({ getParentRoute: () => appLayout, path: '/sites', component: SitesPage });
const teamsRoute = createRoute({ getParentRoute: () => appLayout, path: '/teams', component: () => <TeamsPage tabs={<PeopleTabs active="/teams" />} /> });
const rosterRoute = createRoute({ getParentRoute: () => appLayout, path: '/roster', component: RosterRoute });
const shiftsRoute = createRoute({ getParentRoute: () => appLayout, path: '/shifts', component: ShiftsRoute });
const calendarRoute = createRoute({ getParentRoute: () => appLayout, path: '/calendar', component: CalendarRoute, validateSearch: scheduleSearch });
/** The old İcra cədvəli page: links in older e-mails and bookmarks land on the calendar with the same run (feedback 2026-11-11, item 7). */
const scheduleRoute = createRoute({
  getParentRoute: () => appLayout,
  path: '/schedule',
  validateSearch: scheduleSearch,
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/calendar', search });
  },
});
const problemsRoute = createRoute({ getParentRoute: () => appLayout, path: '/problems', beforeLoad: requireFeature('problems'), component: ProblemsRoute, validateSearch: problemsSearch });
function ProblemsRoute() {
  const search = problemsRoute.useSearch();
  return <ProblemsPage tab={search.tab} report={search.report} />;
}
const tasksRoute = createRoute({ getParentRoute: () => appLayout, path: '/tasks', beforeLoad: requireFeature('tasks'), component: TasksPage, validateSearch: tasksSearch });
const auditsRoute = createRoute({ getParentRoute: () => appLayout, path: '/audits', beforeLoad: requireFeature('audits'), component: AuditsPage, validateSearch: auditsSearch });
const auditScreenRoute = createRoute({ getParentRoute: () => appLayout, path: '/audits/$auditId', beforeLoad: requireFeature('audits'), component: AuditRoute });
const notificationsRoute = createRoute({ getParentRoute: () => appLayout, path: '/notifications', beforeLoad: requireFeature('notifications'), component: NotificationsPage });
const messagesRoute = createRoute({ getParentRoute: () => appLayout, path: '/messages', beforeLoad: requireFeature('notifications'), component: MessagesPage, validateSearch: messagesSearch });
const reportsRoute = createRoute({ getParentRoute: () => appLayout, path: '/reports', beforeLoad: requireFeature('reports'), component: () => <ReportsPage />, validateSearch: reportsPageSearch });

const assignmentsRoute = createRoute({ getParentRoute: () => appLayout, path: '/assignments', component: AssignmentsRoute });
const newAssignmentRoute = createRoute({
  getParentRoute: () => appLayout,
  path: '/assignments/new',
  component: NewAssignmentRoute,
  validateSearch: (s: Record<string, unknown>): { checklistId?: string; copyFrom?: string } => ({
    ...(typeof s.checklistId === 'string' ? { checklistId: s.checklistId } : {}),
    ...(typeof s.copyFrom === 'string' ? { copyFrom: s.copyFrom } : {}),
  }),
});
const assignmentDetailRoute = createRoute({ getParentRoute: () => appLayout, path: '/assignments/$assignmentId', component: AssignmentDetailRoute });
const usersRoute = createRoute({ getParentRoute: () => appLayout, path: '/users', component: () => <UsersPage tabs={<PeopleTabs active="/users" />} /> });
const userDetailRoute = createRoute({
  getParentRoute: () => appLayout,
  path: '/users/$userId',
  component: UserDetailPage,
});
/** Əməkdaş rolları is a Parametrlər tab now (feedback 2026-11-11, item 16); old links land there. */
const rolesRoute = createRoute({
  getParentRoute: () => appLayout,
  path: '/roles',
  beforeLoad: () => {
    throw redirect({ to: '/settings', search: { tab: 'roles' } });
  },
});

const faqRoute = createRoute({ getParentRoute: () => appLayout, path: '/faq', component: FaqPage });
const glossaryRoute = createRoute({ getParentRoute: () => appLayout, path: '/glossary', component: GlossaryPage });
const auditRoute = createRoute({ getParentRoute: () => appLayout, path: '/audit', beforeLoad: requireFeature('usage_log'), component: AuditPage });
const checklistsWs = createRoute({
  getParentRoute: () => appLayout,
  id: 'checklists-ws',
  component: TenantWorkspaceLayout,
});
const checklistsRoute = createRoute({
  getParentRoute: () => checklistsWs,
  path: '/checklists',
  component: ChecklistsPage,
});
const checklistDetailRoute = createRoute({
  getParentRoute: () => checklistsWs,
  path: '/checklists/$checklistId',
  component: ChecklistDetailRoute,
});
const templatesRoute = createRoute({
  getParentRoute: () => checklistsWs,
  path: '/templates',
  component: TemplatesPage,
});
const templateEditorRoute = createRoute({
  getParentRoute: () => checklistsWs,
  path: '/templates/$source/$templateId',
  component: TemplateEditorRoute,
});
const checklistDraftRoute = createRoute({
  getParentRoute: () => checklistsWs,
  path: '/checklists/$checklistId/draft',
  component: ChecklistDraftRoute,
});
const checklistVersionRoute = createRoute({
  getParentRoute: () => checklistsWs,
  path: '/checklists/$checklistId/versions/$versionId',
  component: ChecklistVersionRoute,
});

const platformLoginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/platform/login',
  component: PlatformLoginPage,
});
const platformLayout = createRoute({
  getParentRoute: () => rootRoute,
  id: 'platform',
  component: PlatformLayout,
  beforeLoad: () => {
    if (!platformSession.get()) throw redirect({ to: '/platform/login' });
  },
});
const platformTenantsRoute = createRoute({
  getParentRoute: () => platformLayout,
  path: '/platform/tenants',
  component: PlatformTenantsPage,
});
const platformTemplatesRoute = createRoute({
  getParentRoute: () => platformLayout,
  path: '/platform/templates',
  component: GlobalTemplatesPage,
});
const platformTemplateRoute = createRoute({
  getParentRoute: () => platformLayout,
  path: '/platform/templates/$templateId',
  component: GlobalTemplateEditorPage,
});
const platformTenantWs = createRoute({
  getParentRoute: () => platformLayout,
  path: '/platform/tenants/$tenantId',
  component: PlatformTenantWorkspaceRoute,
});
function PlatformTenantRoute() {
  return <PlatformTenantPage tenantId={platformTenantWs.useParams().tenantId} />;
}
const pt = (path: string, component: () => ReactElement) =>
  createRoute({ getParentRoute: () => platformTenantWs, path, component });
const platformTenantChildren = [
  pt('/', PlatformTenantRoute),
  pt('checklists', ChecklistsPage),
  pt('checklists/$checklistId', ChecklistDetailRoute),
  pt('checklists/$checklistId/draft', ChecklistDraftRoute),
  pt('checklists/$checklistId/versions/$versionId', ChecklistVersionRoute),
  pt('templates', TemplatesPage),
  pt('templates/$source/$templateId', TemplateEditorRoute),
];

export const routeTree = rootRoute.addChildren([
  authLayout.addChildren([loginRoute, forgotRoute, resetRoute, acceptInviteRoute]),
  verifyEmailRoute,
  platformLoginRoute,
  platformLayout.addChildren([
    platformTenantsRoute,
    platformTemplatesRoute,
    platformTemplateRoute,
    platformTenantWs.addChildren(platformTenantChildren),
  ]),
  appLayout.addChildren([
    homeRoute,
    settingsRoute,
    sitesRoute,
    teamsRoute,
    shiftsRoute,
    rosterRoute,
    assignmentsRoute,
    newAssignmentRoute,
    assignmentDetailRoute,
    calendarRoute,
    scheduleRoute,
    problemsRoute,
    tasksRoute,
    auditsRoute,
    auditScreenRoute,
    notificationsRoute,
    messagesRoute,
    reportsRoute,
    rolesRoute,
    usersRoute,
    userDetailRoute,
    auditRoute,
    faqRoute,
    glossaryRoute,
    checklistsWs.addChildren([
      checklistsRoute,
      checklistDetailRoute,
      checklistDraftRoute,
      checklistVersionRoute,
      templatesRoute,
      templateEditorRoute,
    ]),
  ]),
]);

export const router = createRouter({ routeTree, defaultPreload: 'intent' });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
