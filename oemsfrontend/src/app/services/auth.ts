import { inject,Injectable } from '@angular/core';
import { HttpClient,HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TokenResponse{
    access:string;
    refresh:string;
}

export interface UserProfile{
    id:number;
    username:string;
    role:'ADMIN'|'EXAMINER'|'STUDENT';

}

@Injectable({
    providedIn:'root'
})

export class Auth {
    private http=inject(HttpClient);

    private apiurl='http://127.0.0.1:8000/api/token/';
    login(username:string,password:string):Observable<TokenResponse>{
        return this.http.post<TokenResponse>(this.apiurl,{
            username,
            password

        });
    }

    getProfile(): Observable<UserProfile> {

        const token = localStorage.getItem('access_token');

        if (!token) {
            throw new Error('Access token not found. Please log in again.');
        }

        const headers = new HttpHeaders({
            Authorization: `Bearer ${token}`
        });

        return this.http.get<UserProfile>(
            'http://127.0.0.1:8000/api/profile/',
            {headers}

        );

    }

}
