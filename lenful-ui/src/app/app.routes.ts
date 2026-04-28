import { Routes } from '@angular/router';
import { MarketingLayout } from './shared/layouts/marketing-layout/marketing-layout';
import { SellerLayout } from './shared/layouts/seller-layout/seller-layout';

// Marketing
import { HomeComponent } from './features/marketing/home/home';
import { CatalogComponent } from './features/marketing/catalog/catalog';
import { SkuComponent } from './features/marketing/sku/sku';
import { BlogComponent } from './features/marketing/blog/blog';
import { ContactComponent } from './features/marketing/contact/contact';
import { HelpComponent } from './features/marketing/help/help';

// Auth
import { LoginComponent } from './features/auth/login/login';
import { RegisterComponent } from './features/auth/register/register';

// Seller
import { DashboardComponent } from './features/seller/dashboard/dashboard';
import { OrdersComponent } from './features/seller/orders/orders';
import { WalletComponent } from './features/seller/wallet/wallet';
import { DesignsComponent } from './features/seller/designs/designs';
import { StoresComponent } from './features/seller/stores/stores';
import { SettingsComponent } from './features/seller/settings/settings';
import { NotificationsComponent } from './features/seller/notifications/notifications';
import { AnalyticsComponent } from './features/seller/analytics/analytics';
import { CustomersComponent } from './features/seller/customers/customers';
import { DisputesComponent } from './features/seller/disputes/disputes';
import { ProductsComponent } from './features/seller/products/products';
import { ExportComponent } from './features/seller/export/export';
import { ContestComponent } from './features/seller/contest/contest';

export const routes: Routes = [
  // 1. Marketing Site
  {
    path: '',
    component: MarketingLayout,
    children: [
      { path: '', component: HomeComponent },
      { path: 'collections/all', component: CatalogComponent },
      { path: 'page/search-sku', component: SkuComponent },
      { path: 'pages', component: BlogComponent },
      { path: 'contact-us', component: ContactComponent },
      { path: 'page/help-center', component: HelpComponent },
    ]
  },
  
  // 2. Authentication
  {
    path: '',
    children: [
      { path: 'login', component: LoginComponent },
      { path: 'register', component: RegisterComponent },
    ]
  },
  
  // 3-15. Seller Dashboard
  {
    path: '',
    component: SellerLayout,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'orders', component: OrdersComponent },
      { path: 'designs', component: DesignsComponent },
      { path: 'finance/wallet', component: WalletComponent },
      { path: 'stores', component: StoresComponent },
      { path: 'settings', component: SettingsComponent },
      { path: 'notifications', component: NotificationsComponent },
      { path: 'analytics', component: AnalyticsComponent },
      { path: 'customers', component: CustomersComponent },
      { path: 'disputes', component: DisputesComponent },
      { path: 'products', component: ProductsComponent },
      { path: 'export', component: ExportComponent },
      { path: 'contest', component: ContestComponent },
    ]
  },
  { path: '**', redirectTo: '' }
];
