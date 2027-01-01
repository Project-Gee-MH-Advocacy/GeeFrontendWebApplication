import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;

/** A bad module pin must leave the previous site intact. No private checkout or network needed. */
public final class ScriptsBuildShTest {
    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("site fixture ");
        try {
            Path script = Files.createDirectory(root.resolve("scripts")).resolve("build.sh");
            Files.copy(Path.of("scripts/build.sh"), script);
            Files.writeString(root.resolve("index.html"), "fixture");
            Files.writeString(root.resolve("style.css"), "body {}");
            Files.writeString(Files.createDirectory(root.resolve("src")).resolve("page.mjs"), "export {};");
            var old = Files.writeString(Files.createDirectory(root.resolve("dist")).resolve("index.html"), "old");
            var lock = root.resolve("modules.lock");
            Files.writeString(lock, "unlisted " + "a".repeat(40) + " module.mjs " + "0".repeat(64) + "\n");
            reject(root, script, "Unexpected module");
            Files.writeString(lock, "GeePrivacySafeguards " + "a".repeat(40) + " privacy.mjs " + "0".repeat(64) + "\n");
            reject(root, script, "Missing GeePrivacySafeguards");
            var modules = Files.createDirectories(root.resolve("GeePrivacySafeguards/src"));
            Files.writeString(modules.resolve("privacy.mjs"), "export {};");
            reject(root, script, "Digest mismatch");
            if (!Files.readString(old).equals("old")) throw new AssertionError("Existing site changed");
            try (var files = Files.list(root)) {
                if (files.anyMatch(p -> p.getFileName().toString().startsWith(".build."))) {
                    throw new AssertionError("Unfinished build left behind");
                }
            }
        } finally {
            try (var files = Files.walk(root)) {
                for (var file : files.sorted(Comparator.reverseOrder()).toList()) Files.delete(file);
            }
        }
    }

    private static void reject(Path root, Path script, String reason) throws Exception {
        var builder = new ProcessBuilder("bash", script.toString()).redirectErrorStream(true);
        builder.environment().put("GEE_SOURCES", root.toString());
        var child = builder.start();
        String output = String.join("\n", child.inputReader().lines().toList());
        if (child.waitFor() != 1 || !output.contains(reason)) throw new AssertionError(reason + ": " + output);
    }
}
