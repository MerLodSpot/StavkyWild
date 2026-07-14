import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SkipLink } from './layout/skip-link/skip-link';
import { Header } from './layout/header/header';
import { Footer } from './layout/footer/footer';
import { Lightbox } from './shared/ui/lightbox/lightbox';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SkipLink, Header, Footer, Lightbox],
  templateUrl: './app.html',
})
export class App {}
