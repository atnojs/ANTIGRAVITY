<?php
declare(strict_types=1);

// Solo HTTPS y dominios de las plataformas. Fijar la IP pública en cada salto.
function ev_cover_fetch(string $url, bool $image, float $until): ?string
{
    $sites = ['instagram.com','facebook.com','tiktok.com','jopdf.com'];
    $cdn = ['cdninstagram.com','fbcdn.net','tiktokcdn.com','tiktokcdn-eu.com','tiktokcdn-us.com','tiktokv.com','jopdf.com'];
    for ($i=0; $i<5; $i++) {
        if (!preg_match('~^https://([a-z0-9.-]+)/[^\s\\\\]*$~iD', $url, $m)) return null;
        $host = strtolower($m[1]);
        $allowed = false;
        foreach ($image ? $cdn : $sites as $domain) {
            if ($host === $domain || str_ends_with($host, '.'.$domain)) $allowed=true;
        }
        if (!$allowed || microtime(true)>=$until) return null;
        $ip = gethostbyname($host);
        if (!filter_var($ip,FILTER_VALIDATE_IP,FILTER_FLAG_IPV4|FILTER_FLAG_NO_PRIV_RANGE|FILTER_FLAG_NO_RES_RANGE)
            || preg_match('/^(?:100\.(?:6[4-9]|[789]\d|1[01]\d|12[0-7])\.|169\.254\.|0\.|(?:22[4-9]|23\d|24\d|25[0-5])\.)/', $ip)) return null;
        $ms=(int)(1000*($until-microtime(true)));
        if ($ms<=0) return null;
        $buf='';
        $ch=curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS, CURLOPT_FOLLOWLOCATION=>false,
            CURLOPT_RESOLVE=>["$host:443:$ip"], CURLOPT_PROXY=>'',
            CURLOPT_TIMEOUT_MS=>$ms, CURLOPT_CONNECTTIMEOUT_MS=>2500,
            CURLOPT_ENCODING=>'', CURLOPT_USERAGENT=>'EnlacesVarios/1.0 (+https://atnojs.es)',
            CURLOPT_WRITEFUNCTION=>static function($ch,$part) use (&$buf) {
                if (strlen($buf)+strlen($part)>3145728) return 0;
                $buf.=$part;
                return strlen($part);
            }
        ]);
        if (!curl_exec($ch)) return null;
        $status=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
        if ($status===200) return $buf;
        if ($status<300 || $status>=400) return null;
        $url=(string)curl_getinfo($ch,CURLINFO_REDIRECT_URL);
    }
    return null;
}

function ev_cover(string $url): ?string
{
    if (!function_exists('curl_init') || !function_exists('imagecreatefromstring')) return null;
    $until=microtime(true)+8;
    $html=ev_cover_fetch($url,false,$until);
    if (!$html) return null;
    $src='';
    if (preg_match('~<meta\s+[^>]*(?:property|name)=["\']og:image["\'][^>]*>~i',$html,$tag)
        && preg_match('~content=["\']([^"\']+)~i',$tag[0],$m)) {
        $src=html_entity_decode($m[1],ENT_QUOTES|ENT_HTML5,'UTF-8');
    } elseif (preg_match('~^https://(?:[\w-]+\.)*tiktok\.com/~i',$url)
        && preg_match('~"cover"\s*:\s*("https[^"]+")~',$html,$m)) {
        $src=(string)json_decode($m[1]);
    }
    if (!$src) return null;
    $bytes=ev_cover_fetch($src,true,$until);
    if (!$bytes) return null;
    $info=@getimagesizefromstring($bytes);
    if (!$info || min($info[0],$info[1])<140 || $info[0]*$info[1]>8000000
        || !in_array($info[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG,IMAGETYPE_WEBP],true)) return null;
    $img=@imagecreatefromstring($bytes);
    if (!$img) return null;
    $scale=min(1,800/$info[0],960/$info[1]);
    $out=imagescale($img,(int)($info[0]*$scale),(int)($info[1]*$scale));
    if (!$out) return null;
    ob_start();
    imagejpeg($out,null,87);
    $jpeg=ob_get_clean();
    return $jpeg ? 'data:image/jpeg;base64,'.base64_encode($jpeg) : null;
}

