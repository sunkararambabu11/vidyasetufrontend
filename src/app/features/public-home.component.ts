import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';

@Component({
  selector: 'app-public-home',
  standalone: true,
  imports: [RouterLink, ThemeToggleComponent],
  template: `
    <header class="public-header">
      <a routerLink="/" class="brand"><img class="brand-cap" src="/tuitionly-mark.svg" alt="">Edvanced Academics</a>
      <nav><app-theme-toggle></app-theme-toggle><a routerLink="/login" class="nav-link">Log in</a><a routerLink="/register" class="button button-primary">Get started</a></nav>
    </header>
    <main>
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow"><span class="eyebrow-dot"></span> A better way to learn</span>
          <h1>Learning that fits <span>your life.</span></h1>
          <p>Find a tutor who understands your goals. Build a learning plan that works for you, with trusted teachers and support at every step.</p>
          <div class="hero-actions"><a routerLink="/register" class="button button-primary button-large">Find your tutor <span aria-hidden="true">→</span></a><a href="#how-it-works" class="button button-quiet button-large">How it works</a></div>
          <div class="hero-trust"><div class="avatar-stack"><span>AS</span><span>RK</span><span>TM</span></div><p><strong>Personal learning,</strong><br>made simple and supportive.</p></div>
        </div>
        <div class="hero-art" aria-label="Books and graduation cap illustration">
          <div class="art-glow"></div><div class="book book-back"></div><div class="book book-front"></div>
          <svg class="cap" viewBox="0 0 220 145" role="img" aria-label="Graduation cap"><path d="M12 48 110 10l98 38-98 38L12 48Z" fill="#6f32e9"/><path d="M48 68v35c36 25 86 25 124 0V68l-62 24-62-24Z" fill="#8d5af2"/><path d="M203 53v45" stroke="#5422c8" stroke-width="8" stroke-linecap="round"/><circle cx="203" cy="106" r="10" fill="#5422c8"/></svg>
          <div class="hero-note"><span class="note-icon">✓</span><div><strong>Learning, your way</strong><small>Support for every step</small></div></div>
          <div class="floating-pill"><span>✦</span> Trusted tutors</div>
        </div>
      </section>
      <section class="stats-strip"><div><strong>Learn with confidence</strong><span>Profiles reviewed by our team</span></div><div><strong>Your goals come first</strong><span>Personalized learning needs</span></div><div><strong>Safe and simple</strong><span>Private details stay private</span></div></section>
      <section id="how-it-works" class="how-section">
        <div class="section-heading"><span class="eyebrow">HOW Edvanced Academics WORKS</span><h2>A few simple steps to get started</h2><p>Tell us what you need, and we’ll help connect you with the right learning support.</p></div>
        <div class="how-grid">
          <article class="how-card"><span class="step-number">01</span><div class="feature-icon">✎</div><h3>Create your profile</h3><p>Share your learning goals, subjects, schedule, and location in a guided profile.</p></article>
          <article class="how-card"><span class="step-number">02</span><div class="feature-icon">✓</div><h3>Get verified</h3><p>Our team reviews new profiles so families and tutors can connect with confidence.</p></article>
          <article class="how-card"><span class="step-number">03</span><div class="feature-icon">↗</div><h3>Find your fit</h3><p>Explore approved teacher profiles and make an informed choice for your journey.</p></article>
        </div>
      </section>
      <section class="cta-band"><div><span class="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h2>Ready to make learning personal?</h2></div><a routerLink="/register" class="button button-white">Create your free account <span>→</span></a></section>
    </main>
    <footer class="public-footer"><a routerLink="/" class="brand"><img class="brand-cap" src="/tuitionly-mark.svg" alt=""> Tuitionly</a><span>Thoughtful learning starts with the right connection.</span><a routerLink="/login">Sign in</a></footer>
  `
})
export class PublicHomeComponent {}
