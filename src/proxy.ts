import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refresh de sessão + proteção de rotas.
 *
 * Antes, a proteção era só client-side: cada layout tinha um `useEffect`
 * que fazia `router.push("/area-do-proprietario/login")` se o localStorage estivesse vazio. Isso
 * é uma cortina, não uma porta — o HTML da página protegida chegava a ser
 * servido, e bastava escrever no localStorage para "entrar".
 *
 * Aqui a verificação acontece antes de a página existir.
 */

const ROTAS_ADMIN = ["/admin-yield"];
const ROTAS_PROPRIETARIO = ["/area-do-proprietario"];
const ROTAS_PUBLICAS = [
  "/area-do-proprietario/login",
  "/admin-yield/login",
  "/esqueci-senha",
  "/redefinir-senha",
  "/convite",
];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getUser() valida o JWT no servidor de auth. getSession() só lê o cookie,
  // que é falsificável — não serve para decidir acesso.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const ehPublica = ROTAS_PUBLICAS.some(
    (r) => pathname === r || pathname.startsWith(r + "/")
  );
  const querAdmin = ROTAS_ADMIN.some((r) => pathname.startsWith(r)) && !ehPublica;
  const querProprietario =
    ROTAS_PROPRIETARIO.some((r) => pathname.startsWith(r)) && !ehPublica;

  if (!user && (querAdmin || querProprietario)) {
    const url = request.nextUrl.clone();
    url.pathname = querAdmin ? "/admin-yield/login" : "/area-do-proprietario/login";
    // preserva o destino para voltar depois do login
    url.searchParams.set("proximo", pathname);
    return NextResponse.redirect(url);
  }

  if (user && (querAdmin || querProprietario)) {
    const { data: papel } = await supabase.rpc("papel_do_utilizador", {
      uid: user.id,
    });

    // Um proprietário autenticado não entra no painel da gestora, e
    // vice-versa — sem isto, qualquer sessão válida abriria as duas áreas.
    if (querAdmin && papel !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = papel === "proprietario" ? "/area-do-proprietario" : "/admin-yield/login";
      return NextResponse.redirect(url);
    }
    if (querProprietario && papel !== "proprietario") {
      const url = request.nextUrl.clone();
      url.pathname = papel === "admin" ? "/admin-yield" : "/area-do-proprietario/login";
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: [
    // tudo excepto estáticos, imagens e favicon
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
