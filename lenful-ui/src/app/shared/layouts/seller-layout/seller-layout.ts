import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SellerSidebar } from '../../components/seller-sidebar/seller-sidebar';
import { SellerHeader } from '../../components/seller-header/seller-header';

@Component({
  selector: 'app-seller-layout',
  imports: [RouterOutlet, SellerSidebar, SellerHeader],
  templateUrl: './seller-layout.html',
  styleUrl: './seller-layout.scss',
})
export class SellerLayout {}
