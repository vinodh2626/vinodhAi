import { TestBed } from '@angular/core/testing';
import { Gemini } from './gemini';
import { provideHttpClient } from '@angular/common/http';

providers: [
  provideHttpClient()
]

describe('Gemini', () => {
  let service: Gemini;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Gemini);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
