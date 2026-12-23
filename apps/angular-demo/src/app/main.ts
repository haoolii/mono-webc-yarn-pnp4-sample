import '@my-library/ui/web-component';
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Demo } from '../pages/report';
bootstrapApplication(Demo, { providers: [provideZonelessChangeDetection()] }).catch(console.error);
