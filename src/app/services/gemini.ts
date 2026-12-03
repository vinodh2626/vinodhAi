import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class Gemini {

  private http = inject(HttpClient);

  sendMessage(message: string): Observable<{ reply: string }> {
    return this.http.post<{ reply: string }>(
      'http://localhost:3000/api/chat',
      { message }
    );
  }
}