FROM --platform=linux/amd64 maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package -DskipTests

FROM --platform=linux/amd64 eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/hotel-booking-server-0.0.1-SNAPSHOT.jar app.jar

# Tạo thư mục upload để tránh lỗi không tìm thấy
RUN mkdir -p /app/uploads

EXPOSE 8089
ENTRYPOINT ["java", "-jar", "app.jar"]
