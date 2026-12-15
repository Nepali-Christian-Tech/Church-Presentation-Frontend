import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Bible, BibleInfo } from './bible.model';
import { Song } from './song.model';

@Injectable({
  providedIn: 'root'
})
export class SongBibleService {

  private http = inject(HttpClient);
  private baseApi = environment.apiURL;

  /** All songs including lyrics. */
  public getSongs(): Observable<Song[]> {
    return this.http.get<Song[]>(`${this.baseApi}/songs`);
  }

  public getBibleInfo(): Observable<BibleInfo[]> {
    return this.http.get<BibleInfo[]>(`${this.baseApi}/bible/book-info`);
  }

  /** Rows of one chapter. Chapter 0 is the book introduction. */
  public getBibleChapter(book: number, chapter: number): Observable<Bible[]> {
    return this.http.get<Bible[]>(`${this.baseApi}/bible/${book}/${chapter}`);
  }
}
