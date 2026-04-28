import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MarketingNavbar } from '../../components/marketing-navbar/marketing-navbar';
import { MarketingFooter } from '../../components/marketing-footer/marketing-footer';

@Component({
  selector: 'app-marketing-layout',
  imports: [RouterOutlet, MarketingNavbar, MarketingFooter],
  templateUrl: './marketing-layout.html',
  styleUrl: './marketing-layout.scss',
})
export class MarketingLayout {}
