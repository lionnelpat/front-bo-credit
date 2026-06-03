import {NgModule} from '@angular/core';
import {RouterModule} from '@angular/router';
import {LoginComponent} from './login/login.component';
import {ForgotPasswordComponent} from "./forgot-password/forgot-password.component";

@NgModule({
    imports: [RouterModule.forChild([
        { path: 'login', component: LoginComponent  },
        { path: 'forgot-password', component: ForgotPasswordComponent },
        { path: '**', redirectTo: '/notfound' }
    ])],
    exports: [RouterModule]
})
export class AuthRoutingModule { }
