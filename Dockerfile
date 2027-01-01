# Vitrina: one image with Spring Boot serving the React build (and the Open Graph tags).
# Build from the repository root:  docker compose -f compose.prod.yaml build

# 1. React -> static files
FROM --platform=$BUILDPLATFORM node:24-alpine AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# Store settings (WhatsApp number, Meta Pixel ID, texts) come from the database
# and are editable in /admin/settings; frontend/.env no longer holds them.
RUN npx vite build --outDir /build/static --emptyOutDir

# 2. Spring Boot jar, with the React files in static/
FROM --platform=$BUILDPLATFORM eclipse-temurin:25-jdk AS backend
WORKDIR /build/backend
COPY backend/mvnw backend/pom.xml ./
COPY backend/.mvn .mvn
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY backend/src src
COPY --from=frontend /build/static src/main/resources/static
# Tests run before deploying (./mvnw test), not in the image build.
RUN ./mvnw -q -B package -DskipTests \
 && java -Djarmode=tools -jar target/*.jar extract \
      --destination /build/extracted --application-filename app.jar

# 3. Small runtime image
FROM eclipse-temurin:25-jre
# UTC everywhere: Morocco permanently returned to GMT+0 on 2026-09-20, which older JDK tzdb builds miss.
# Keeping the container and JVM in UTC makes order timestamps and statistics stable and DST-free.
ENV TZ=UTC
RUN groupadd --system vitrina && useradd --system --gid vitrina vitrina
WORKDIR /app
COPY --from=backend /build/extracted /app
USER vitrina
EXPOSE 8080
ENTRYPOINT ["java", "-Duser.timezone=UTC", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
