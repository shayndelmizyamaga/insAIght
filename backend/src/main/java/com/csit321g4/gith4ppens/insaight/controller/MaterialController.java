
package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;
import com.csit321g4.gith4ppens.insaight.service.MaterialService;

@RestController
@RequestMapping("/material/api")
@CrossOrigin(origins = "http://localhost:5173")
public class MaterialController {

    @Autowired
    MaterialService mserv;

    // C - CREATE
    @PostMapping("/postNewMaterial")
    public MaterialEntity postMaterial(@RequestBody MaterialEntity material) {
        return mserv.postMaterial(material);
    }

    // R - READ
    @GetMapping("/getAllMaterials")
    public List<MaterialEntity> getAllMaterials() {
        return mserv.getAllMaterials();
    }

    // U - UPDATE
    @PutMapping("/putMaterial")
    public MaterialEntity putMaterial(@RequestParam int id, @RequestBody MaterialEntity newDetails) {
        return mserv.putMaterial(id, newDetails);
    }

    // D - DELETE
    @DeleteMapping("/deleteMaterial/{id}")
    public String deleteMaterial(@PathVariable int id) {
        return mserv.deleteMaterial(id);
    }

    // Handle missing material errors
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleNotFound(NoSuchElementException ex) {
        return ex.getMessage();
    }
}
