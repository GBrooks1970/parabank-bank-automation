@{
    # Docker Official Image. Multi-platform index resolved and reviewed 2026-10-07
    # (previously 2026-09-14, 2026-09-01 and 2026-08-01). Base-image rebuild only: the index still reports
    # carlossg/docker-maven revision 1efa2614402e9645749d6e235c93ada60762b267 and
    # version 3.9.16-eclipse-temurin-17-noble, over eclipse-temurin:17-jdk-noble.
    MavenBuilder = @{
        Tag    = 'maven:3.9.16-eclipse-temurin-17-noble'
        Digest = 'sha256:1a352420f7aba21f5ad08df31bab55f74c013fb491f1ae8ab1dd7ff9ed698584'
    }

    # Docker Official Image. Matches the FROM tag in parasoft/parabank@d1bf006.
    # Multi-platform index resolved and reviewed 2026-09-01 (previously 2026-08-01).
    # Base-image rebuild only: the index still reports docker-library/tomcat revision
    # 1609469c3fc33e26ee9b86820047588fb687220c and version 10.1.57-jre21-temurin-noble,
    # over eclipse-temurin:21-jre-noble.
    ParaBankRuntime = @{
        Tag    = 'tomcat:10.1.57-jre21-temurin-noble'
        Digest = 'sha256:0d187897e49c9ef3f642f52d19db7f4eab20657f4ab086e680481e10eb69d3fa'
    }

    # Official Grafana k6 image. Multi-platform OCI index resolved and reviewed 2026-12-26
    # (promoted into config/container-image-pins.psd1 under PB-MAINT-01 / PB-3(a), aligned
    # with @types/k6@^2.0.1 in package.json).
    K6Runner = @{
        Tag    = 'grafana/k6:2.4.0'
        Digest = 'sha256:d41bb79cd8de5a7ad619b53570e3712633e8bff0937010a5c6c57a4747e7a276'
    }
}
