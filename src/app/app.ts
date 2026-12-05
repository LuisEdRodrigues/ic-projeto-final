import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Anuncio } from './anuncio';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Anuncio],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
