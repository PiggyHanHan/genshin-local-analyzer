// SPDX-License-Identifier: MIT
// Copyright (c) 2024 IceDynamix and auto-artifactarium contributors
// Changes copyright (c) 2026 tawan475
// Key-loading change copyright (c) 2026 PiggyHanHan
// See THIRD_PARTY_NOTICES.md.

fn main() {
    protobuf_codegen::Codegen::new()
        .pure()
        .cargo_out_dir("protos")
        .include("protos")
        .inputs(["protos/protos.proto"])
        .run_from_script();

    println!("cargo::rerun-if-changed=build.rs");
    println!("cargo::rerun-if-changed=protos/protos.proto");

    // The game client keys are not part of this repository. Read the optional
    // local files and write them next to the generated protos; an absent key
    // becomes an empty string, so the crate still builds and auto sync reports
    // that it has no key instead of failing to compile.
    let out = std::path::PathBuf::from(std::env::var_os("OUT_DIR").expect("Cargo sets OUT_DIR"));
    for name in ["private_key_4.pem", "private_key_5.pem"] {
        let source = std::path::Path::new("keys").join(name);
        println!("cargo::rerun-if-changed={}", source.display());
        let data = std::fs::read(&source).unwrap_or_default();
        std::fs::write(out.join(name), data).expect("writing the key placeholder");
    }
}
