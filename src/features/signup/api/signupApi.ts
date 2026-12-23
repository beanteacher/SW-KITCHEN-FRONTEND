import { CURRENT_POLICY } from "@/entities/policy";
import { apiRequest } from "@/shared/api";
import type { SignupDto } from "../model/dto/signupDto";

export * as SignupApi from "./signupApi";

const BASE_URL = "member";

const withVersions = (agreements: SignupDto.Agreements) => ({
  ...agreements,
  termsVersion: CURRENT_POLICY.terms.version,
  privacyVersion: CURRENT_POLICY.collect.version,
  marketingVersion: CURRENT_POLICY.marketing.version,
});

// 가입하면 바로 로그인된다 (서버가 토큰 쿠키를 준다)
export const signup = (data: SignupDto.SignupForm) =>
  apiRequest<SignupDto.LoginResult>(BASE_URL, {
    method: "post",
    json: { ...data, agreements: withVersions(data.agreements) },
  });

export const socialSignup = (agreements: SignupDto.Agreements) =>
  apiRequest<SignupDto.LoginResult>(`${BASE_URL}/social`, {
    method: "post",
    json: { agreements: withVersions(agreements) },
  });

// 같은 사람의 기존 계정에 이 소셜을 잇고 로그인한다. 아이디 가입 계정이면 그 비밀번호가 필요하다
export const socialLink = (password?: string) =>
  apiRequest<SignupDto.LoginResult>(`${BASE_URL}/social/link`, {
    method: "post",
    json: { password },
  });
