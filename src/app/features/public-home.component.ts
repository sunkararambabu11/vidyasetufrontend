import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-public-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './public-home.component.html'
})
export class PublicHomeComponent implements OnInit, OnDestroy {
  currentSlide = 0;
  private carouselTimer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.carouselTimer = setInterval(() => this.nextSlide(), 5000);
  }

  ngOnDestroy(): void {
    if (this.carouselTimer) {
      clearInterval(this.carouselTimer);
    }
  }

  showSlide(index: number): void {
    this.currentSlide = index;
  }

  previousSlide(): void {
    this.currentSlide = (this.currentSlide + 2) % 3;
  }

  nextSlide(): void {
    this.currentSlide = (this.currentSlide + 1) % 3;
  }
}
